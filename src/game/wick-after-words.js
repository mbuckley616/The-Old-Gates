// What four people from burned Ashenmoor say at Hearthwick (docs/story/after-ashenmoor.md, passed by Michael on 28 Dec 2026, issue #3468: "Yes, as
// written."; Session 3929). WORDS ONLY: copied by a script from the draft on his Dialog tab (docs/story/talk/draft-wick-after.json) and never typed again; the
// `jumps` suite holds the two against each other. Reword a line here only when he has. The shape is game/wick-words.js's; what each condition means, and
// where the four are, is world/wickafter.js.
export const NESSA = {
  starts: [
    ['Nessa: you told Wat to sell, and it is the visit after he made ready', 'nessa_sold'],
    ['Nessa: you told Wat to keep, and it is the visit after he made ready', 'nessa_kept'],
  ],
  nodes: {
    nessa_sold: { tell: [['', 'She is behind Oda’s bar with her sleeves up, and the pots are done.']], say: [['', 'She won’t let me pay, so I’m doing her pots. Sit down. Have you eaten?']],
      opts: [['How did you get out?', 'nessa_out'], ['What about the Hammer and Sheaf?', 'nessa_inn'], ['Farewell.', null]] },
    nessa_kept: { tell: [['', 'She is up on the horse whose tag says Two Nights.']], say: [['', 'This one’s called Two Nights. I’ve told him it’s been a good deal longer than that. Have you eaten?']],
      opts: [['How did you get out?', 'nessa_out'], ['What about the Hammer and Sheaf?', 'nessa_inn'], ['Farewell.', null]] },
    nessa_out: { say: [['', 'Barnaby came knocking. I had forty bowls washed, and I left them on the side.']],
      opts: [['What about the Hammer and Sheaf?', 'nessa_inn'], ['Farewell.', null]] },
    nessa_inn: { say: [['', 'The roof was alight when I looked. I only looked the once.']],
      opts: [['How did you get out?', 'nessa_out'], ['Farewell.', null]] },
  },
};
export const BARNABY = {
  starts: [
    ['Barnaby: you told Wat to sell, and it is the visit after he made ready', 'barnaby_sold'],
    ['Barnaby: you told Wat to keep, and it is the visit after he made ready', 'barnaby_kept'],
  ],
  nodes: {
    barnaby_sold: { tell: [['', 'He is at the long table in the inn with a pair of brass scales in front of him, and nothing in them.']], say: [['', 'I brought the scales. A whole shop, and I picked up the scales.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['Farewell.', null]] },
    barnaby_kept: { tell: [['', 'He sits very straight on the dun horse, with his hands well away from its mouth.']], say: [['', 'The tag says not to unsaddle him. I haven’t dared. He’s bitten me twice.']],
      opts: [['What happened?', 'barnaby_happened'], ['What will you do now?', 'barnaby_now'], ['Farewell.', null]] },
    barnaby_happened: { say: [['', 'I knocked on every door on my side of the square. I didn’t cross the square.']],
      opts: [['What will you do now?', 'barnaby_now'], ['Farewell.', null]] },
    barnaby_now: { say: [['', 'Open a shop. I don’t know how to do anything else.']],
      opts: [['What happened?', 'barnaby_happened'], ['Farewell.', null]] },
  },
};
export const MIRA = {
  starts: [
    ['Mira: you told Wat to sell, and it is the visit after he made ready', 'mira_sold'],
    ['Mira: you told Wat to keep, and it is the visit after he made ready', 'mira_kept'],
  ],
  nodes: {
    mira_sold: { tell: [['', 'She is kneeling at the door of a stall with her box open and a strip of clean sheet in her teeth. She takes it out.']], say: [['', 'Burns, mostly, and feet. Everybody walked, and nobody had the right shoes on.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['Did anybody else come this way?', 'mira_else'], ['Farewell.', null]] },
    mira_kept: { tell: [['', 'She is going along the horses on foot, touching each rider on the boot.']], say: [['', 'Wait. I’m counting. Four. It was four at the top of the pass.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['Did anybody else come this way?', 'mira_else'], ['Farewell.', null]] },
    mira_hurt: { say: [['', 'No. I brought my box and forgot my coat. Ask me when it rains.']],
      opts: [['Did anybody else come this way?', 'mira_else'], ['Farewell.', null]] },
    mira_else: { say: [['', 'Corwin had the children in his wagon. He was ahead of us, and then we couldn’t see him.']],
      opts: [['Are you hurt?', 'mira_hurt'], ['Farewell.', null]] },
  },
};
export const TOM = {
  starts: [
    ['Tom: you told Wat to sell, and it is the visit after he made ready', 'tom_sold'],
    ['Tom: you told Wat to keep, and it is the visit after he made ready', 'tom_kept'],
  ],
  nodes: {
    tom_sold: { tell: [['', 'He is sitting in the straw of an empty stall with his boots off, looking at the manger.']], say: [['', 'They’ve put me where a horse was. It’s drier than my house.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['Will you go back?', 'tom_back'], ['Farewell.', null]] },
    tom_kept: { tell: [['', 'He stands at the end of the line, holding a horse by the rope. His bag is on its back.']], say: [['', 'I’ll not get up on it. I’ve never been on one. It can carry the bag, and I’ll walk.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['Will you go back?', 'tom_back'], ['Farewell.', null]] },
    tom_sheep: { say: [['', 'I opened the gate. That’s all I’d time for. They’ll be up on the scarp, if they’ve any sense, and they haven’t.']],
      opts: [['Will you go back?', 'tom_back'], ['Farewell.', null]] },
    tom_back: { say: [['', 'There’s barley standing. Somebody’ll have to.']],
      opts: [['Where are your sheep?', 'tom_sheep'], ['Farewell.', null]] },
  },
};
