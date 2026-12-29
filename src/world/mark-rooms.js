/* The Mark, piece 16: the rooms behind the lamps (Session 4037). One line a room; each is a file of its own by the rule at the head of world/ironhaven-rooms.js, its id begins `mark-`, and what they
   are all built with is mark-rooms-kit.js. A lamp outside a door says there is one behind it. EVERY ONE WARMS: a fire in its middle, or two stoves, in the `fires` its build returns. Nobody is in any of them until
   piece 17: a row's `keep` lists who would be where, in the room's own metres: { id, x, z, y, yaw, does } */
import { ALEHOUSE } from './mark-rooms-alehouse.js';
import { BATHS } from './mark-rooms-baths.js';
import { CAPTAINS } from './mark-rooms-captains.js';
import { COUSINS } from './mark-rooms-cousins.js';
import { BED, INN } from './mark-rooms-inn.js';
import { KEEP_HALL } from './mark-rooms-keep.js';
import { OVER } from './mark-rooms-over.js';

/* [its jump-in, the room, how far in one stands, the hour, the name, what it shows, what to try] */
const IN = [
  ['mark-room-alehouse', ALEHOUSE, 1.6, 19.5, 'The Mark: the alehouse at Port Blackhand', 'inside a ship turned keel up, at nightfall: a stove at either end, a bar made of her own boat, and everything worth having in it taken from the other three coasts', 'Walk to both stoves, then go out by the door.'],
  ['mark-room-captains', CAPTAINS, 2.6, 19.5, 'The Mark: the captains’ hall at Port Blackhand', 'inside the biggest ship they ever took, keel up, at nightfall. Two fires, a table with a chair for every captain and no two alike, and the heads of eight ships looking down', 'Go to the deck at the far right end, and look at the chart.'],
  ['mark-room-keep', KEEP_HALL, 2.6, 16, 'The Mark: the great hall of the keep', 'just inside the doors of the great hall over the city, in the afternoon. A long fire, a ship hung over it, and at the far end seven chairs in a half ring, all of one height: the Mark has seven captains and no king', 'Stand on the rings between the chairs, then climb the stair beside the door to the loft.'],
  ['mark-room-baths', BATHS, 0.9, 15.5, 'The Mark: the hot baths', 'inside the hot baths, in the afternoon. The mountain comes in at the far end, and its hot spring runs into a pool ten metres long. People sit along both sides of it. Now and then one of them goes round the screen to the ice, on purpose', 'Go round the screen on the left and into the cold one. Then get into the hot pool and stay in it for fifteen seconds.'],
  ['mark-room-over', OVER, 1.2, 14, 'The Mark: the house over the drop', 'inside a small house that stands half out over the ravine, by day. The boards at the back are laid a hand apart, with thirty metres of air under them. Nobody is in it yet; look at what is there', 'Walk out on to the open boards and look down, then up at the shelf. Then climb the stair on the right to the loft.'],
  ['mark-room-inn', INN, 1.3, 19.5, 'The Mark: the inn', 'inside the inn on the third terrace, at nightfall. Its rooms are the cabins of ships that were taken, brought up the cliff whole. One of them has a bed you can pay for', 'Go up the stair at the far right and once round the gallery. Then find the white cabin whose door is open, and rest in the bed.'],
  ['mark-room-cousins', COUSINS, 1.6, 11, 'The Mark: the cousins’ hall', 'inside the great hall of the west, in the morning. It is a family’s: looms at the windows, five small beds in a row, and children’s things everywhere', 'Walk round the fire, past the looms and the little beds, and look for the drawings on the walls.'],
];
const jumps = (kit) => Object.fromEntries(IN.map(([id, room, d, hour, name, what, say]) => { const [x, z, yaw] = room.stand; return [id, { name, what, say, hour, zone: room.id, at: [x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, yaw], y: 0, setup() { kit.glider(200); } }]; }));
export const ROOMS = { id: 'rooms', order: 16, replaces: [], rooms: IN.map((r) => r[1]), beds: [BED], jumps };
