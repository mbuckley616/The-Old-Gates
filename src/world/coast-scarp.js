/* The Gilded Coast, piece 11: the lip, the scarp road, its gatehouse and the falls.
   Not built yet: laid out empty by Session 3697. What a piece is and what its row may hold: the head of world/coast-parts.js,
   and docs/regions/gilded-coast-pieces.md.
   Its ground (x; z): -720 to -330; -640 to 20.
   The grey stand-ins that are its to replace: gatehouse, falls */
import * as P from './coast-plan.js';

/* the turf where everyone who comes this way walks out to look: a track off the road, and the edge itself worn thin */
const EDGE = P.PLAN.lip;
function paint(T) {
  T.stroke(T.pts([[-714, -338], [-696, -342], [-672, -346], [EDGE.x - 2, EDGE.z]]), 3.4, '#5a0000', 1.6);
  for (const [x, z, r, c] of [[-3, 0, 8, '#4a0000'], [-2, 9, 6, '#400000'], [-3, -10, 6, '#400000']]) T.disc(EDGE.x + x, EDGE.z + z, r, c, 2.5);
}
export const SCARP = { id: 'scarp', order: 11, replaces: [], paint };
