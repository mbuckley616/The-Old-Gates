/* The Mark, piece 16: the rooms behind the lamps (Session 4037). One line a room; each is a file of its own by the rule at the head of world/ironhaven-rooms.js, its id begins `mark-`, and what they
   are all built with is mark-rooms-kit.js. A lamp outside a door says there is one behind it. EVERY ONE WARMS: a fire in its middle, or two stoves, in the `fires` its build returns. Nobody is in any of them until
   piece 17: a row's `keep` lists who would be where, in the room's own metres: { id, x, z, y, yaw, does } */
import { ALEHOUSE } from './mark-rooms-alehouse.js';

/* [its jump-in, the room, how far in one stands, the hour, the name, what it shows, what to try] */
const IN = [
  ['mark-room-alehouse', ALEHOUSE, 1.6, 19.5, 'The Mark: the alehouse at Port Blackhand', 'inside a ship turned keel up, at nightfall: a stove at either end, a bar made of her own boat, and everything worth having in it taken from the other three coasts. Nobody is in it yet', 'Walk to both stoves, then go out by the door.'],
];
const jumps = (kit) => Object.fromEntries(IN.map(([id, room, d, hour, name, what, say]) => { const [x, z, yaw] = room.stand; return [id, { name, what, say, hour, zone: room.id, at: [x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, yaw], y: 0, setup() { kit.glider(200); } }]; }));
export const ROOMS = { id: 'rooms', order: 16, replaces: [], rooms: IN.map((r) => r[1]), jumps };
