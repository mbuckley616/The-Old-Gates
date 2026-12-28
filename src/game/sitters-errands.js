// The errands of the four who sit by the old stones that are not Hodge's (Session 3830; docs/story/the-sitters-lines.md, its section 6: every line is the
// page's). They are here, and not with the people, because a journal and a tracker must read a save that was made before its owner's region has come.
//   `orla`   the world's flag for what became of her: nothing yet, 'soup' (you ate it and said nothing) or 'told' (you told her, and she went home)
import { G } from './ctx.js';
import { flag } from './state.js';
import { stage, setStage } from './quests.js';
import { sat, sitterQuest } from './sitters.js';
import { MARKS } from '../world/layout.js';
import { REGIONS } from '../world/regions.js';
import { THINGS } from '../world/seachart.js';

export const soup = () => flag('orla') === 'soup', home = () => flag('orla') === 'told';

/* whether anybody can go out to her: in the first act there is no ship to be had, so an errand to her camp is not handed to one who could never do it (Session 3898).
   The talk is the same, and she may still begin hers herself once somebody comes */
export const seaway = () => !(G.act && G.act.on) || !!flag('ship');

/* ---- Everyone's Out: Bartle's */
MARKS.sitter_bartle = { x: -111.4, z: -465.4, zone: 'ironhaven', room: 'iron-pegs' };
sitterQuest('everyones_out', { name: 'Everyone’s Out', stages: {
  10: { obj: 'Take the blankets and the lamp oil to Orla, out at sea', mark: 'sitter_orla', log: 'There are forty pegs in the hall of the mages’ tower, and one man, who keeps the floor clean under them. He gave me blankets for one of the forty. He can’t take them himself, in case somebody comes home.' },
  20: { obj: 'Return to Bartle at the mages’ tower', mark: 'sitter_bartle', log: 'She counted the oil first.' },
  /* she went home before they were brought; or she was brought them, and went home before he was told of it, which the page has no line for */
  100: { get log() { if (!home()) return 'I told Bartle what she said and what she didn’t. He has gone up to air a bed.'; return sat('orla:brought') ? 'Orla had the blankets and the oil. She has gone home.' /* a draft: the page has no line for it */ : 'There was nobody at the camp to give them to.'; } },
} });
/* ---- One More Winter: Wen's and Orla's, begun by whichever is met first. 25 is the stone tried and found cold. `orla:marked` is what she put on your map
   as you ate: 'fountain', 'falls', or 'none' where you had found them both */
MARKS.sitter_wen = { x: -73.26, z: -191.8, zone: 'ironhaven', room: 'iron-wen' };
MARKS.sitter_vault = { x: 477.9, z: 83.4 /* the slit in the rock: `VAULT.spot`, world/ironhaven-outside-vault.js */, zone: 'ironhaven', room: 'iron-vault' };
/* out at sea a place is where it lies in the world less where the sea's middle is held just now (world/sea.js); the rock is `CAMP` of world/orlarock.js from its tower */
const at = (dx, dz) => ({ zone: 'sea', get x() { const o = REGIONS.sea ? REGIONS.sea.origin : [0, 0]; return THINGS.town.x + dx - o[0]; }, get z() { const o = REGIONS.sea ? REGIONS.sea.origin : [0, 0]; return THINGS.town.z + dz - o[1]; } });
MARKS.sitter_orla = at(-177.2, 130.4); MARKS.sitter_tower = at(0, 0);
MARKS.sitter_fountain = { x: 201, z: -471, zone: 'coast' }; MARKS.sitter_falls = { x: -580, z: -87, zone: 'coast' };
const ATE = { fountain: 'She gave me the big bowl and marked my map: a fountain, on the Coast, that has never run. She says one more winter.', falls: 'She gave me the big bowl and marked my map: a place behind the great falls, on the Coast, where one of them used to sit. She says one more winter.', none: 'She gave me the big bowl and looked at my map, and had nothing to add to it. She says one more winter.' };
sitterQuest('one_more_winter', { name: 'One More Winter', stages: {
  10: { obj: 'Ask Orla to come home, at her camp out at sea', mark: 'sitter_orla', log: 'Wen has kept the top room for her mother for eleven years. It is dry, and the chimney is swept, though I am not to say so. I am just to ask her.' },
  20: { obj: 'Get to the drowned tower, and climb to the stone at its top', mark: 'sitter_tower', get log() { return sat('orla:asked') ? 'I asked her. One more winter, she says. She says it the way other people say good morning.' : 'Orla has a house made of other people’s boats, one pot, one chair, and a boat she will not lend. She has been here thirty years. She told me I was stood in front of it.'; } },
  25: { obj: 'Find the gate under Ironhaven’s lake', mark: 'sitter_vault', log: 'I climbed it and put my hand on it. It was a wet stone. She had the soup ready when I came down.' },
  30: { obj: 'Go back to Orla’s camp', mark: 'sitter_orla', log: 'The dead were all round the foot of the tower, and I went back over the top of them. I could see her lamp the whole way. It is the only one out there.' },
  40: { obj: 'Go to Wen’s house, in Low Town', mark: 'sitter_wen', get log() { return home() ? 'She rowed out and she rowed back. When I left she was reading her letters. She did not mark my map and I did not ask her to.' : ATE[sat('orla:marked') || 'none']; } },
  100: { get log() { return home() ? 'Orla is at Wen’s table with the small boy on her knee. He waved.' : 'There is a man in the top room. He pays on Hearthday and keeps the shutter closed.'; } },
} });
/* Orla has gone home: an errand to her camp is over (asked as she goes) */
export const nobodyThere = () => { if (stage('everyones_out') === 10) setStage('everyones_out', 100); };
