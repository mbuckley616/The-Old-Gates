// The Warden's three new bodies, to be chosen between by fighting them (Session 3832; Michael, 27 Dec 2026: "MUCH better. This
// is great. Now he just needs to be polished / have his look updated, he is still very prototype-esque in appearance").
// The world's flag `warden_body` ('a', 'b' or 'c') gives him one of them, set by the jump-ins `warden-a`, `-b` and `-c`
// alone; without it he is as he was. A file of game/late-all.js, so a start fetches none of it.
import { S, setFlag } from '../game/state.js';
import { harness, masonry, taken } from './warden-body.js';
import { wardenPose } from './warden-pose.js';

const OF = { a: harness, b: masonry, c: taken };
/* asked by a Warden as he is made (`BODIES`, foes.js) */
export const wardenDrawn = () => { const build = OF[S.w.flags && S.w.flags.warden_body]; return build ? { build, attach: wardenPose } : null; };

const WHAT = {
  a: ['The Warden: empty king’s armour', 'A test: the first of three new looks for the Warden, the boss of the first dungeon. A dead king’s armour with nobody inside it, lit from within, a broken crown of rings over the helm. The fight is the one you know.'],
  b: ['The Warden: living stones', 'A test: the second of three new looks for the Warden, the boss of the first dungeon. The gate’s own stones in the shape of a man, with a hole through his chest and a face cut in the top one. The fight is the one you know.'],
  c: ['The Warden: a knight turning to stone', 'A test: the third of three new looks for the Warden, the boss of the first dungeon. A very old knight whose left side has gone to stone, small pillars grown out of his shoulder. The fight is the one you know.'],
};
export const wardenJumps = (z, fit) => Object.fromEntries(Object.entries(WHAT).map(([k, [name, what]]) => ['warden-' + k, { quest: true, name, what, zone: 'gate',
  say: 'He is ahead, before the ring. White breath from his helm begins two or three swings in a row: strike after the last.', at: [0, z, 0], setup() { fit(); setFlag('warden_body', k); } }]));
