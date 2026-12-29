// What four people from burned Ashenmoor say at Hearthwick. Drafts (Session 3948), made again from Michael's note of 28 Dec 2026 on the first ones (Session 3929): "At least
// one of them should be distraught … Another should be optimistic in spite of the circumstances and just happy to be alive. The rest should be a mixture of both." His to
// change on the Dialog tab. WORDS ONLY: written by a script from docs/story/talk/draft-wick-after.json, and the `jumps` suite holds the two against each other: change both.
// The shape is game/wick-words.js's; what each condition means, and where the four are, is world/wickafter.js.
export const NESSA = {
  starts: [
    ['Nessa: you told Wat to sell, and it is the visit after he made ready', 'nessa_sold'],
    ['Nessa: you told Wat to keep, and it is the visit after he made ready', 'nessa_kept'],
    ['Nessa: you told Wat to sell, and have said that it is dead: from the next visit on', 'nessa_again'],
  ],
  nodes: {
    nessa_sold: { tell: [['', 'She is behind Oda’s bar with her sleeves up, washing a pot that is clean.']], say: [['', 'Have you eaten? Sit down. Not there, that’s the fire. …No, sit where you like. It’s only me that can’t look at it.']],
      opts: [['How did you get out?', 'nessa_out'], ['What did you see?', 'nessa_saw'], ['Will you go back to the Hammer and Sheaf?', 'nessa_inn'], ['The beast in the square is dead. I killed it.', 'nessa_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    nessa_kept: { tell: [['', 'She is up on the horse whose tag says Two Nights, and has the reins tight in both hands.']], say: [['', 'Is there anybody behind you? On the road? …No. Good. Have you eaten? One of us should.']],
      opts: [['How did you get out?', 'nessa_out'], ['What did you see?', 'nessa_saw'], ['Will you go back to the Hammer and Sheaf?', 'nessa_inn'], ['The beast in the square is dead. I killed it.', 'nessa_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    nessa_again: { say: [['', 'Have you eaten? Oda’s moved my stool, so I needn’t see the hearth. I never asked her to.\n\nI’ve told everybody in here what you did. Some of them twice.']],
      opts: [['How did you get out?', 'nessa_out'], ['What did you see?', 'nessa_saw'], ['Will you go back to the Hammer and Sheaf?', 'nessa_inn'], ['Farewell.', null]] },
    nessa_out: { say: [['', 'Barnaby came knocking. I had forty bowls washed, and I left them on the side.\n\nI should have put them away. I keep thinking that. Forty bowls.']],
      opts: [['What did you see?', 'nessa_saw'], ['Will you go back to the Hammer and Sheaf?', 'nessa_inn'], ['The beast in the square is dead. I killed it.', 'nessa_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    nessa_saw: { say: [['', 'A light went by my window, low down. I thought, who’s out with a lamp?\n\nIt was the beast. The light was in its back, all the way down, like the cracks in a stove door. And I’d gone right up to the glass to see.']],
      opts: [['How did you get out?', 'nessa_out'], ['Will you go back to the Hammer and Sheaf?', 'nessa_inn'], ['The beast in the square is dead. I killed it.', 'nessa_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    nessa_inn: { say: [['', 'The roof was alight when I looked. I only looked the once.\n\nI’d have to lay a fire in that room every morning. I couldn’t strike the flint. No, I’ll not go back.']],
      opts: [['How did you get out?', 'nessa_out'], ['What did you see?', 'nessa_saw'], ['The beast in the square is dead. I killed it.', 'nessa_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    nessa_dead: { say: [['', 'It’s out, then? That light on its back? You saw it go out?\n\nThank you. Oh, thank you. I’d feed you till you were ninety, if I had a kitchen.']],
      opts: [['How did you get out?', 'nessa_out'], ['What did you see?', 'nessa_saw'], ['Will you go back to the Hammer and Sheaf?', 'nessa_inn'], ['Farewell.', null]] },
  },
};
export const BARNABY = {
  starts: [
    ['Barnaby: you told Wat to sell, and it is the visit after he made ready', 'barnaby_sold'],
    ['Barnaby: you told Wat to keep, and it is the visit after he made ready', 'barnaby_kept'],
    ['Barnaby: you told Wat to sell, and have said that it is dead: from the next visit on', 'barnaby_again'],
  ],
  nodes: {
    barnaby_sold: { tell: [['', 'He is at the long table in the inn with a pair of brass scales in front of him, and nothing in them.']], say: [['', 'Sit down, sit down! Look at that. I had a whole shop to save, and I picked up the scales.\n\nI had an egg this morning. I’ve had an egg every morning for thirty years, and I never tasted one till today.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['Will you go back?', 'barnaby_back'], ['The beast in the square is dead. I killed it.', 'barnaby_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    barnaby_kept: { tell: [['', 'He sits very straight on the dun horse, with his hands well away from its mouth.']], say: [['', 'He’s bitten me twice. Look, there’s the bruise. I’ve never been so pleased with a bruise.\n\nI’m alive to have it, you see.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['Will you go back?', 'barnaby_back'], ['The beast in the square is dead. I killed it.', 'barnaby_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    barnaby_again: { say: [['', 'Another day! That’s one more than I’d counted on. I say so to everybody. Mira tells me I say it rather loud.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['Will you go back?', 'barnaby_back'], ['Farewell.', null]] },
    barnaby_happened: { say: [['', 'I knocked on every door on my side of the square. I didn’t cross the square. The beast was standing in the middle, up on its hind legs, and it looked at me.\n\nThen it turned round and looked at the houses on the other side. And I was glad.']],
      opts: [['What will you do now?', 'barnaby_now'], ['Will you go back?', 'barnaby_back'], ['The beast in the square is dead. I killed it.', 'barnaby_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    barnaby_now: { say: [['', 'Open a shop. A cart would do. A tray!\n\nI got up in the dark today, to see the sun come up. I’m a shopkeeper. I’ve never once looked.']],
      opts: [['What happened?', 'barnaby_happened'], ['Will you go back?', 'barnaby_back'], ['The beast in the square is dead. I killed it.', 'barnaby_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    barnaby_back: { say: [['', 'No. Oh, no. I only knocked on the doors on my own side of the square. If I went back, I’d have to look at the other side every morning.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['The beast in the square is dead. I killed it.', 'barnaby_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    barnaby_dead: { say: [['', 'Dead? Truly? Oh, bless you. Thank you! I’ve lain there every night thinking, it saw me, it knows which one I am. And then it’s morning, and here I am again.\n\nI don’t know what I did to deserve to be here. I do know, that’s the trouble. Nothing.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['Will you go back?', 'barnaby_back'], ['Farewell.', null]] },
  },
};
export const MIRA = {
  starts: [
    ['Mira: you told Wat to sell, and it is the visit after he made ready', 'mira_sold'],
    ['Mira: you told Wat to keep, and it is the visit after he made ready', 'mira_kept'],
    ['Mira: you told Wat to sell, and have said that it is dead: from the next visit on', 'mira_again'],
  ],
  nodes: {
    mira_sold: { tell: [['', 'She is kneeling at the door of a stall with her box open and a strip of clean sheet in her teeth. She takes it out.']], say: [['', 'Burns, mostly, and feet. Everybody walked, and nobody had the right shoes on.\n\nThat’s four times I’ve rolled this bandage. My hands won’t do it straight.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['Did anybody else come this way?', 'mira_else'], ['Will you go back?', 'mira_back'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    mira_kept: { tell: [['', 'She is going along the horses on foot, touching each rider on the boot.']], say: [['', 'Wait. I’m counting. Four. It was four at the top of the pass.\n\nI know it’s four. I’ll just do it again.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['Did anybody else come this way?', 'mira_else'], ['Will you go back?', 'mira_back'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    mira_again: { say: [['', 'The burns are closing. Nobody’s sleeping, and I’ve nothing in the box for that.\n\nI’m managing. Ask me something else.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['Did anybody else come this way?', 'mira_else'], ['Will you go back?', 'mira_back'], ['Farewell.', null]] },
    mira_hurt: { say: [['', 'No. I brought my box and forgot my coat. Ask me when it rains.']],
      opts: [['What did you see?', 'mira_saw'], ['Did anybody else come this way?', 'mira_else'], ['Will you go back?', 'mira_back'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    mira_saw: { say: [['', 'I smelled the beast before I saw it. Hot iron, and hair burning, and a sickroom with the window shut.\n\nI’ve boiled everything I own, and I can still smell it on the bandages. Here, try. …No. Nobody else can smell it either.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['Did anybody else come this way?', 'mira_else'], ['Will you go back?', 'mira_back'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    mira_else: { say: [['', 'Corwin had the children in his wagon. He was ahead of us, and then we couldn’t see him.\n\nEdna told us to go. I looked round for her all the way up.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['Will you go back?', 'mira_back'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Edna’s alive. She’s at home.', 'mira_edna', 'you have found Edna alive, and have not said so'], ['Farewell.', null]] },
    mira_back: { say: [['', 'I don’t want to. Whoever’s still lying there, it would be me that saw to them, and I know all their names.\n\nBut Edna never came. I’ve packed my box to go and look for her, twice. I unpacked it, twice.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['Did anybody else come this way?', 'mira_else'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Edna’s alive. She’s at home.', 'mira_edna', 'you have found Edna alive, and have not said so'], ['Farewell.', null]] },
    mira_edna: { say: [['', 'Alive. Oh, that stubborn woman.\n\nThen somebody will have to go and look at her, and there’s only me. Not today. I can’t do it today.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['The beast in the square is dead. I killed it.', 'mira_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    mira_dead: { say: [['', 'You got near enough to kill it, and you’re still on your feet. Thank you. Thank you.\n\nLook, my hands have stopped shaking. They’ll start again, they do. But look at that.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['What did you see?', 'mira_saw'], ['Did anybody else come this way?', 'mira_else'], ['Will you go back?', 'mira_back'], ['Farewell.', null]] },
  },
};
export const TOM = {
  starts: [
    ['Tom: you told Wat to sell, and it is the visit after he made ready', 'tom_sold'],
    ['Tom: you told Wat to keep, and it is the visit after he made ready', 'tom_kept'],
    ['Tom: you told Wat to sell, and have said that it is dead: from the next visit on', 'tom_again'],
  ],
  nodes: {
    tom_sold: { tell: [['', 'He is sitting at the back of the stall with his boots off and his arms round his knees, where he can see out.']], say: [['', 'Did you shut the gate? …No. There isn’t one.\n\nThey’ve put me where a horse was. It’s dry. It’s drier than my house.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['What did you see?', 'tom_saw'], ['Will you go back?', 'tom_back'], ['The beast in the square is dead. I killed it.', 'tom_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    tom_kept: { tell: [['', 'He stands at the end of the line. He has the horse’s rope wound twice round his hand.']], say: [['', 'I’ll not get up on it. You can’t hear, up there, with the hooves going. You’d not hear that beast coming.\n\nI’ll walk. I’m all right walking.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['What did you see?', 'tom_saw'], ['Will you go back?', 'tom_back'], ['The beast in the square is dead. I killed it.', 'tom_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    tom_again: { say: [['', 'I slept. A bit. There’s a horse at the end lies down about midnight, and if it’ll lie down then I can.\n\nDid I say I opened the gate? For the sheep. I did open it.']],
      opts: [['What did you see?', 'tom_saw'], ['Will you go back?', 'tom_back'], ['Farewell.', null]] },
    tom_sheep: { say: [['', 'I opened the gate. That’s all I’d time for. They’ll be up on the scarp, if they’ve any sense.\n\nI did open it. They could get out. I opened the gate.']],
      opts: [['What did you see?', 'tom_saw'], ['Will you go back?', 'tom_back'], ['The beast in the square is dead. I killed it.', 'tom_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    tom_saw: { say: [['', 'I thought it was a wolf. I went out and shouted at it. You shout at a wolf and it goes.\n\nIt stood up. And it howled, and there was somebody in it. Like somebody calling, down a well. I nearly answered.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['Will you go back?', 'tom_back'], ['The beast in the square is dead. I killed it.', 'tom_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    tom_back: { tell: [['', 'A horse stamps. He looks round at it, and goes on looking.']], say: [['', 'That was the horse.\n\nThere’s barley in my field that wants cutting. Let it stand. I’d be out there on my own, and I’d be listening. I can’t. No.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['What did you see?', 'tom_saw'], ['The beast in the square is dead. I killed it.', 'tom_dead', 'you have killed what was in the square, and have not said so'], ['Farewell.', null]] },
    tom_dead: { say: [['', 'Dead. All of it? You looked? You’d want to look. It was down on four legs, and then it stood up.\n\nThank you. I mean it. Thank you, I— What was that?']],
      opts: [['It was nothing, Tom.', 'tom_nothing']] },
    tom_nothing: { say: [['', 'Nothing. No. It was nothing.\n\nI opened the gate, you know. For the sheep.']],
      opts: [['What did you see?', 'tom_saw'], ['Will you go back?', 'tom_back'], ['Farewell.', null]] },
  },
};
