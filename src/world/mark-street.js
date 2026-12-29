/* The Mark, piece 3: the city's one great street (Session 4024). A stair from the harbour's deck to the captains' court, a fire under a roof on every terrace it crosses, the river that
   falls beside it, and the bridges. What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: s 274 to 340, w -152 to -340, and the three bridges over the ravine.
   Every edge and landing is where world/mark-plan.js has it (`STAIRS`, `HEARTHS`, `BRIDGES`): the terraces either side are laid to s 274 and from s 340, at `level(k) + 0.12` */
import { PARTS } from './mark.js';
import { STAIRS } from './mark-plan.js';
import { begin } from './mark-kit.js';

export const SPAN = [274, 340];
/* the kit's own links lay the whole of each terrace's length themselves, this street's too (world/mark-kit.js, `KIT`) */
const kitLaysIt = () => PARTS.some((p) => p.id === 'kit' && (p.replaces || []).includes('east'));

export const STREET = {
  id: 'street', order: 3, replaces: [],
  *build(g, zone) {
    const D = begin(g, zone, { id: 'street' });
    if (!kitLaysIt()) for (const k of [2, 3, 4, 5, 6]) D.terrace({ k, s: SPAN });
    for (const t of STAIRS) if (!t.side) D.stair(t);
    return yield* D.done();
  },
};
