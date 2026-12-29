// The jump-ins of the five rings (Session 3837; world/fiverings.js), handed to game/shipjumps.js as rows.
import { G } from './ctx.js';
import { THINGS } from '../world/seachart.js';
import { FIRST, QUAY, RINGS, YAW, at } from '../world/fiverings.js';

const X = THINGS.rings.x, Z = THINGS.rings.z, BERTH = [QUAY.x - 3, QUAY.z + 10], lie = { zone: 'sea', x: X, z: Z, on: BERTH, yaw: Math.PI / 2, v: 0, set: 0 };   /* the middle ring, in the world; and she lies along the quay */
const TOP = at(FIRST.u - 6.5, 0), FOUR = at(RINGS[3].u + 4.6, RINGS[3].v);
export const RING_START = { rings: { zone: 'sea', x: X, z: Z, on: [440, 226], yaw: 1.4, v: 14, set: 2 }, ringsfoot: lie, ringstop: lie, ringslast: lie };
const made = ['redmouth', 'portclare', 'aurenne'];
export const ringRows = (row) => ({
  'sea-rings': row('rings', made, { name: 'The five rings: coming to them', hour: 16.6, what: 'A test: your ship under full sail, and on her right bow five tall broken rings of carved stone, hanging in the air over five rocks. The nearest rock has a quay at its foot, twenty seconds off. Take in the sails with back, lie near it, and jump across or swim. Then go up the stair', say: 'Take in sail before the first rock. The quay is on this side.' }),
  'sea-rings-foot': row('ringsfoot', made, { ashore: true, name: 'The five rings: the foot of the climb', hour: 10.4, pitch: 0.1, at: [QUAY.x - 4, QUAY.z + 0.5, 0.9], y: QUAY.top + 0.02, what: 'You stand on the quay of the first rock with your ship beside it. The stair goes up round the rock, half a minute to the top. Where it has fallen the steps hang in the air. A fall into the water costs nothing', say: 'Up the stair, to the left. Jump the gaps.' }),
  'sea-rings-top': row('ringstop', made, { ashore: true, name: 'The five rings: ready to fly', hour: 17.6, pitch: 0.06, at: [...TOP, YAW], y: FIRST.top + 0.6, what: 'You stand on the first rock with all five rings before you in a line. Run off the end of the stone path through the first ring, and hold Space to glide. Fly through all five without coming down. Rising air between them lifts you, and it is weaker each time. Each ring gives back your magic. Miss one and the water costs nothing: it carries you back to the quay', say: 'Run off the end and hold Space. All five in one flight.' }),
  'sea-rings-last': row('ringslast', made, { ashore: true, then() { const R = G.fiverings; R.lit = [true, true, true, true, false]; R.flown = R.keep = true; R.columns[3].was = R.columns[3].rise; R.columns[3].rise = 12.5; }, name: 'The five rings: the last of them', hour: 18.4, pitch: 0.12, at: [...FOUR, YAW], y: RINGS[3].y - 15.4, what: 'Four of the five rings are lit, and you stand under the fourth. Run off the rock, hold Space, and go up through the rising air to the last ring. (For this test alone that air is stronger, because you begin lower than you would in flight.) Then hold on', say: 'Run off, hold Space, and fly through the last ring.' }),
});
