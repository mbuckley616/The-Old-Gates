// The jump-ins of the marks in the world (Session 3977; ui/worldmarks.js, game/questmarks.js): a person, an area, and a street of doors. The fourth, a door
// in a city, needs the first act behind it, and is with the act's own (`mark-door`, game/actjumps.js)
import { S } from './state.js';
import { setStage } from './quests.js';

const past = (q, ...to) => { for (const s of to) setStage(q, s); };
export const markJumps = ({ facing, arrived, met }) => ({
  'mark-person': { quest: true, name: 'Quest marks: people', what: 'The square of Ashenmoor in the morning, with three errands finished and nobody told yet. The bright mark is over Bram, whose quest you follow; the small ones are over Mira and Tom. Look at a mark to read whose it is. Open the journal, choose By quest, and follow another.', hour: 9.5,
    say: 'Follow the bright mark to Bram.', at: facing(-32.3, 162.2, -22.2, 127.6), setup() { arrived(); met('bram', 'mira', 'tom', 'edna'); past('moonwort', 10, 20); past('grey_wheat', 10, 20); past('first_blood', 10, 20); } },
  'mark-area': { quest: true, name: 'Quest marks: a place to search', what: 'The hill road east of the river, below an old watchtower held by outlaws. Corwin’s strongbox is in there somewhere. The mark leads you to the edge of the place, where the ground is lit along a ring, and then it goes: the rest is for you to find.', hour: 17,
    say: 'Walk toward the mark.', at: facing(456, -98, 540, -130), setup() { arrived(); met('corwin'); setStage('strongbox', 10); S.c.follow = 'strongbox'; } },
  'mark-doors': { name: 'Signs over doors', what: 'The Avenue in Coeur de Vie, the city on the Gilded Coast, under the arches. A small pale arch over a door means you can go in, and its name shows when you are close. The apothecary’s is just ahead on your left, the baker’s is across the street, and the inn is further on. A door with no sign is only for show.', hour: 10.5, zone: 'coast',
    say: 'Walk down the Avenue and look at the doors.', at: facing(248, -422.8, 262, -423.6), y: 36.2, setup() { arrived(); } },
});
