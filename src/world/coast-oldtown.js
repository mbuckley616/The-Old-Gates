/* The Gilded Coast, piece 6: the old town and the great church (Session 3721). What a piece is and what its row may hold:
   the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. Its ground (x; z): 226 to 480; -30 to 290.
   ITS FILES. coast-oldtown-plan.js: the lanes, the squares and the ground under them. -church.js: the church, outside, and
   the way up it. -things.js: what stands in the squares, and
   the terraces by the grand stair. -crooked.js: what makes the houses lean, the arches, and the bridge to the roofs.
   THE CHURCH'S DOORS, shut until piece 19 opens them, in the region's x and z: the west ones (322.4, 134) and (322.4, 123 and
   145), y 52, look west over the parvis; the north and south ones (378, 113.5) and (378, 154.5), y 52 */
import { polyD, riverD, SOUTH } from './coast-plan.js';
import { town, spans } from './coast-oldtown-crooked.js';
import { paveSteps } from './coast-paving.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { shelter } from './shelter.js';
import { mapMark } from './mapmarks.js';
import { LANES, SQUARES, BOX, land, outside } from './coast-oldtown-plan.js';
import { church, Holy, AT, LOFT } from './coast-oldtown-church.js';
import { things } from './coast-oldtown-things.js';
import { southCourt } from './coast-southcourt.js';
import { GROVE } from './coast-southcourt-plan.js';
import { plant } from './coast-trees.js';

/* the ground behind the walk along the river's bluff (coast-river-banks.js), paved up to it */
const BROW = [[229, 9], [282, 24], [301, 28.5], [320, 31], [370, 33], [393, 32.5]];
/* the court outside the palace's south gate, and the gateway's own floor, where the land came up through the flags. Nobody had paved it (Session 3760) */
const SOUTH_COURT = [[397, 11.7], [467.5, 11.7], [467.5, 27], [470.5, 35], [471, 62.5], [393, 62.5], [393, 24], [397, 22]];
const Q = SQUARES, sq = Object.values(Q), plot = (q) => (q.poly ? { poly: q.poly } : { x: q.x, z: q.z, r: q.r });

function* build(g, zone) {
  const near = new Holy(true, zone), far = new Holy(false, null); yield* church(near); yield; yield* church(far); yield;
  const fine = near.mesh('coast:oldtown:church:near'); yield; nearFar(g, 'coast:oldtown:church', [AT.x, AT.y + 25, AT.z], fine, far.mesh('coast:oldtown:church:far'), 170);
  yield; const D = yield* town(g, zone, { id: 'oldtown', look: 'old', ok: (x, z) => x > BOX[0] + 1 && x < 476 && z < BOX[3] - 1 && polyD(x, z, SOUTH) < -1.5 && riverD(x, z) > 44 && !BROW.some(([a, b], i) => i && Math.abs((x - BROW[i - 1][0]) * (b - BROW[i - 1][1]) - (z - BROW[i - 1][1]) * (a - BROW[i - 1][0])) / Math.hypot(a - BROW[i - 1][0], b - BROW[i - 1][1]) < 6.5 && x > BROW[i - 1][0] - 2 && x < a + 2),
    keep: [[320, 420, 109, 160], [393, 467, 3, 63], ...sq.map(plot)], open: (x, z) => sq.some((q) => outside(q, x, z) < 0),
    streets: LANES.map((L) => ({ pts: L.pts, wide: L.wide + 0.5, storeys: L.id === 'round' || L.id === 'terrace' ? [2, 3] : [2, 4], width: [5, 7.4], depth: [6.8, 9.2], gap: 0.07, shops: ['cart', 'west'].includes(L.id) ? 0.4 : 0.16, roofs: { side: 0.45, front: 0.36, hip: 0.13, flat: 0.06 } })) });
  yield; const m = yield* paveSteps(g, zone, { id: 'oldtown', kind: 'sett', within: BOX, steps: 0.3, ways: [...Object.values(Q).map((q) => ({ ...plot(q), kind: 'sett', turn: q.turn ?? 0.6 })), { box: [319, 419, 106.5, 161], kind: 'slab' }, ...LANES.map((L) => ({ pts: L.pts, wide: L.wide + 0.3, kind: L.kind, steps: L.ramp ? 9 : 0.3 })), { pts: BROW, wide: 11, steps: 9 }, { poly: GROVE, kind: 'gravel', wet: 0.6 }, { poly: SOUTH_COURT, kind: 'slab' }] });
  const roof = (id, x0, x1, z0, z1, floor, top, open) => shelter({ id: 'coast:oldtown:' + id, zone: 'coast', kind: 'stone', x: AT.x + (x0 + x1) / 2, z: AT.z + (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, top, floor, open });
  roof('loft', -43, -33, -16, -6, AT.y + 27, LOFT + 11.5, true); roof('turret', -0.4, 5, -14.4, -8.6, AT.y - 1, AT.y + 30.7, false);
  yield; build.trouble = m.trouble; const T = yield* things(g, zone, D); yield; const K = yield* southCourt(g, zone); yield; plant(g, 'oldtown'); yield; build.spans = spans(g, zone, D);
  return { lit: [...T.lit, ...K.lit], smokes: K.smokes, chests: [{ id: 'coast:oldtown:loft', x: AT.x - 41.4, z: AT.z - 14.4, y: LOFT, yaw: Math.PI / 4, reach: 3 }] };
}
/* the land's own paving taken up between the lanes: gardens and yards behind the houses, down to the bluff */
const YARDS = [[222, 4], [262, 14], [292, 22], [300, 30], [392, 34], [392, 64], [468, 64], [479, 70], [479, 240], [474, 290], [336, 276], [262, 206], [220, 92]];
/* a trodden edge of earth, and inside it the ground under the paving: the paving's own ground run out past it was a blue-grey blur (Session 3763) */
const paint = (T) => {
  const round = (q, o) => (q.poly ? { poly: q.poly } : { poly: Array.from({ length: 16 }, (_, i) => [q.x + Math.cos(i * Math.PI / 8) * (q.r + o), q.z + Math.sin(i * Math.PI / 8) * (q.r + o)]) }), lanes = (o) => LANES.map((L) => ({ pts: L.pts, wide: L.wide + o }));
  T.grass(YARDS); T.bare([...sq.map((q) => round(q, 1.4)), { box: [316, 422, 104, 163] }, ...lanes(2.2)], '#a80000'); T.bare([...sq.map((q) => round(q, -1)), { box: [319.5, 418.5, 107.5, 159.5] }, ...lanes(-1.8)]);
};

mapMark('coast', 'The old town', 372, 214, 'land', { small: true });

export const OLDTOWN = {
  id: 'oldtown', order: 6, replaces: ['old-houses', 'church'], build, land, paint, views: [{ jump: 'coast-oldtown-church', name: 'Before the great church of the old town' }, { jump: 'coast-south-court', name: 'In the palace’s south court' }], get trouble() { return build.trouble; },
  jumps: (kit) => ({
    'coast-oldtown': { name: 'The Gilded Coast: the old town', what: 'at the edge of the capital’s old town in the afternoon, where two lanes part at a well. Go up by any lane and lose yourself; the church’s towers show the way', hour: 15, zone: 'coast', say: 'Pick a lane and go up.', at: kit.facing(294, 57, 312, 66), setup() { kit.leaper(200); kit.S.c.glide = true; } },
    'coast-oldtown-church': { name: 'The Gilded Coast: the great church', what: 'before the doors of the great church, late in the afternoon. The doors open, and there is a way up to the bells for whoever finds it', hour: 16.6, zone: 'coast', say: 'Find the way up to the bells.', at: kit.facing(303, 134, 330, 134), pitch: 0.3, setup() { kit.leaper(200); kit.S.c.glide = true; } },
    'coast-south-court': { name: 'The Gilded Coast: the south court', what: 'outside the palace’s south gate in the middle of the morning, where the old town comes to sit: plane trees with seats round them, a few poor stalls, old men at their bowls, and a trough where the carters water their horses. The great church is up the stair on the right', hour: 10.2, zone: 'coast', say: 'Sit down under the trees, or go up to the old town.', at: kit.facing(427.4, 27.4, 433, 46), setup() { kit.leaper(200); kit.S.c.glide = true; } },
    'coast-south-court-noon': { name: 'The Gilded Coast: the south court at noon', what: 'the same square a little before noon: hot food at a stand, a quarrel by the cart, children running round a tree, washing on a line, a dog who hopes for something, and pigeons that go up if you run at them', hour: 11.6, zone: 'coast', say: 'Run through the pigeons, then look round.', at: kit.facing(427.4, 27.4, 430.4, 40), setup() { kit.leaper(200); kit.S.c.glide = true; } },
    'coast-south-court-evening': { name: 'The Gilded Coast: the south court in the evening', what: 'the same square at dusk, with paper lanterns lit over it: a man on a pipe and a drum, a ring of people clapping, four who dance, and a game of bowls that gets a cheer', hour: 19.1, zone: 'coast', say: 'Walk up to the music, then over to the bowls.', at: kit.facing(427.4, 27.4, 430.4, 40), setup() { kit.leaper(200); kit.S.c.glide = true; } },
    'coast-south-court-night': { name: 'The Gilded Coast: the south court at night', what: 'the same square at half past ten, empty but for two men at a brazier and a dog asleep beside it', hour: 22.5, zone: 'coast', say: 'Go over to the fire.', at: kit.facing(429.2, 28.6, 434, 46), setup() { kit.leaper(200); kit.S.c.glide = true; } },
    'coast-oldtown-roofs': { name: 'The Gilded Coast: the old town’s roofs', what: 'up with the bells of the great church, with the whole city below. Jump off and glide, or go down by the parapet and the north aisle’s roof to a stone bridge, and over the roofs to the river’s wall', hour: 17, zone: 'coast', say: 'Look round, then jump.', at: [AT.x - 38.5, AT.z - 12.6, -0.3], y: LOFT, setup() { kit.leaper(200); kit.S.c.glide = true; } },
  }),
};
