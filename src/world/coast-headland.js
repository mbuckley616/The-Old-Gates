/* The Gilded Coast, piece 16: the headland, its arch, the needle and the rising air (Session 3714). What a piece is and what
   its row may hold: the head of world/coast-parts.js. Its ground (x; z): 560 to 930; -1016 to -690. The arch is
   coast-headland-arch.js, of the stone in coast-headland-stone.js; the needle is
   coast-headland-needle.js, sheer all round, so that nothing climbs it and no leap from a boat gains it.
   The rising air (`AIR`) stands on the cliff's face between the two and serves both ways: up from the arch and over to the needle, and from
   the needle, lower than the cliff, back into it and up again. The sentinel that is to live here stands on a test link only
   until Michael says where: its place is before the arch on the land side, and is empty. Names are drafts */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { NEEDLE, RUIN } from './coast-plan.js';
import { buildNeedle } from './coast-headland-needle.js';
import * as Land from './land.js';
import { mapMark } from './mapmarks.js';
import { buildArch, hill, HILL, LIT, litAt } from './coast-headland-arch.js';

const N = { x: NEEDLE.x, z: NEEDLE.z };
export const AIR = { id: 'coast-headland', zone: 'coast', region: 'coast', x: 753, z: -852, r: 18, tall: 100, floor: 0 };
mapMark('coast', 'The old arch', RUIN.x, RUIN.z, 'stones', { side: 'w', small: true, at: 'at the old arch', near: 60 });

/* the land's own pillar is let down under the sea: the rock drawn there is the needle */
const PIT = [806, 886, -840, -760];
function sunk(x, z, h) { return h > -13 && Math.hypot(x - N.x, z - N.z) < 38 ? -13 : h; }

export const HEADLAND = {
  id: 'headland', order: 16, replaces: ['headland'],
  land: [{ box: HILL, y: hill }, { box: PIT, y: sunk }],
  clear: [{ x: RUIN.x, z: RUIN.z, r: 66 }],
  paint(T) { T.grass([[640, -966], [716, -966], [738, -900], [722, -862], [676, -862], [634, -900]]); },
  lifts: [AIR],
  names: [[RUIN.x, RUIN.z, 60, 'The Old Arch'], [N.x, N.z, 20, 'The Needle']],
  life: () => ({ flocks: [{ x: N.x, z: N.z, y: 60, r: 26, n: 9, kind: 1 }, { x: 738, z: -870, y: 74, r: 34, n: 6, kind: 1 }] }),
  *build(g, zone) { yield* buildArch(g, zone); yield; return { chests: [yield* buildNeedle(g, zone, N, Land.region())] }; },
  tick(dt, p, hour) { LIT.value = 1.1 * litAt(hour); },
  views: [{ jump: 'coast-headland', name: 'The arch on the headland' }],
  jumps({ facing, glider }) {
    const setup = () => { glider(200); S.c.glide = true; };
    return {
      'coast-headland': { name: 'The Gilded Coast: the arch on the headland', what: 'on the grass before a broken arch fifty metres tall, on a cliff over the sea, as the sun goes down. There is a way up it, over the hill on its left. A few of its old signs are lit at this hour', hour: 18.2, zone: 'coast', say: 'There is a way up it, on the left.', at: facing(634, -862, 690, -884), pitch: -0.12, setup },
      'coast-needle': { name: 'The Gilded Coast: the cliff before the needle', what: 'on the cliff’s edge below the arch, by a column of rising air, on a clear afternoon. A rock stands out in the sea with a chest on its head, and only a glide reaches it. The glide is yours', hour: 15.5, zone: 'coast', say: 'Jump, hold jump to glide, and let the air lift you.', at: facing(732, -868, 846, -822), setup },
    };
  },
};
void G;
