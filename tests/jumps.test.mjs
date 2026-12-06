// Jump-ins (Session 3055; docs/design/jump-ins.md, rule 6: "one suite boots them all"). index.html?jump=<id> puts a stock character
// in one moment of the game past the title and the creator, in through WORLD.enter, on save slots of its own. This opens every id in
// JUMPS and checks it reaches play (in the open world at its spot, the title and creator gone, the banner up, no page error), that
// ?jump alone lists every id, and that the player's own saves (their index, Continue, a row in their store, a carried world) read the
// same after every jump as before. Basic, not bulletproof: it does not judge what each jump shows.
// Session 3057: the suite runs in two halves (tests/jumpskit.mjs); this is the first, the even ids of JUMPS, and the list of every id.
// Session 3064: in four quarters now (fourteen jumps of the systems and bodies lanes); this is the first, every fourth id from 0, and the list.
import { jumpSuite } from './jumpskit.mjs';
await jumpSuite(0, 4);
