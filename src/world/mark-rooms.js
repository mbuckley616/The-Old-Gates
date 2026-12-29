/* The Mark, piece 16: the rooms behind the lamps (Session 4037). One line a room; each is a file of its own by the rule at the head of world/ironhaven-rooms.js, its id begins `mark-`, and what they
   are all built with is mark-rooms-kit.js. A lamp outside a door says there is one behind it. EVERY ONE WARMS: a fire in its middle, or two stoves, in the `fires` its build returns. Nobody is in any of them until
   piece 17: a row's `keep` lists who would be where, in the room's own metres: { id, x, z, y, yaw, does } */
import { ALEHOUSE } from './mark-rooms-alehouse.js';
import { CAPTAINS } from './mark-rooms-captains.js';
import { KEEP_HALL } from './mark-rooms-keep.js';

/* [its jump-in, the room, how far in one stands, the hour, the name, what it shows, what to try] */
const IN = [
  ['mark-room-alehouse', ALEHOUSE, 1.6, 19.5, 'The Mark: the alehouse at Port Blackhand', 'inside a ship turned keel up, at nightfall: a stove at either end, a bar made of her own boat, and everything worth having in it taken from the other three coasts. Nobody is in it yet', 'Walk to both stoves, then go out by the door.'],
  ['mark-room-captains', CAPTAINS, 2.6, 19.5, 'The Mark: the captains’ hall at Port Blackhand', 'inside the biggest ship they ever took, keel up, at nightfall. Two fires, a table with a chair for every captain and no two alike, and the heads of eight ships looking down', 'Go to the deck at the far right end, and look at the chart.'],
  ['mark-room-keep', KEEP_HALL, 2.6, 16, 'The Mark: the great hall of the keep', 'just inside the doors of the great hall over the city, in the afternoon. A long fire, a ship hung over it, and at the far end seven chairs in a half ring, all of one height: the Mark has seven captains and no king', 'Stand on the rings between the chairs, then climb the stair beside the door to the loft.'],
];
const jumps = (kit) => Object.fromEntries(IN.map(([id, room, d, hour, name, what, say]) => { const [x, z, yaw] = room.stand; return [id, { name, what, say, hour, zone: room.id, at: [x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, yaw], y: 0, setup() { kit.glider(200); } }]; }));
export const ROOMS = { id: 'rooms', order: 16, replaces: [], rooms: IN.map((r) => r[1]), jumps };
