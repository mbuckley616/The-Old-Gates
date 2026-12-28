// The errands of the four who sit by the old stones that are not Hodge's (Session 3830; docs/story/the-sitters-lines.md, its section 6: every line is the
// page's). They are here, and not with the people, because a journal and a tracker must read a save that was made before its owner's region has come.
//   `orla`   the world's flag for what became of her: nothing yet, 'soup' (you ate it and said nothing) or 'told' (you told her, and she went home)
import { flag } from './state.js';
import { stage, setStage } from './quests.js';
import { sat, sitterQuest } from './sitters.js';
import { MARKS } from '../world/layout.js';

export const soup = () => flag('orla') === 'soup', home = () => flag('orla') === 'told';

/* ---- Everyone's Out: Bartle's */
MARKS.sitter_bartle = { x: -111.4, z: -465.4, zone: 'ironhaven', room: 'iron-pegs' };
sitterQuest('everyones_out', { name: 'Everyone’s Out', stages: {
  10: { obj: 'Take the blankets and the lamp oil to Orla, out at sea', mark: 'sitter_orla', log: 'There are forty pegs in the hall of the mages’ tower, and one man, who keeps the floor clean under them. He gave me blankets for one of the forty. He can’t take them himself, in case somebody comes home.' },
  20: { obj: 'Return to Bartle at the mages’ tower', mark: 'sitter_bartle', log: 'She counted the oil first.' },
  /* she went home before they were brought; or she was brought them, and went home before he was told of it, which the page has no line for */
  100: { get log() { if (!home()) return 'I told Bartle what she said and what she didn’t. He has gone up to air a bed.'; return sat('orla:brought') ? '' : 'There was nobody at the camp to give them to.'; } },
} });
/* Orla has gone home: an errand to her camp is over (asked as she goes) */
export const nobodyThere = () => { if (stage('everyones_out') === 10) setStage('everyones_out', 100); };
