/* The Gilded Coast, piece 18: the palace's rooms (Session 3729). What a piece is and what its row may hold: the head of
   world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. The palace itself is coast-palace*.js.
     the public gallery  coast-rooms-palace-gallery.js   the court's north-east door
     the great hall      coast-rooms-palace-hall.js      the court's south-east door
     the kitchens        coast-rooms-palace-kitchen.js   the south pavilion's crossing
     the guardroom       coast-rooms-palace-guard.js     the north gate's yard; and out again on the roof
   What they are built with is -build.js, and their light and the sea outside their windows -light.js */
import { GALLERY } from './coast-rooms-palace-gallery.js';
import { GREAT } from './coast-rooms-palace-hall.js';
import { KITCHENS } from './coast-rooms-palace-kitchen.js';
import { GUARDROOM } from './coast-rooms-palace-guard.js';

export const ROOMS_PALACE = {
  id: 'rooms-palace', order: 18, replaces: [], views: [{ jump: 'coast-palace-hall', name: 'The palace’s great hall' }], rooms: [GALLERY, GREAT, KITCHENS, GUARDROOM],
  jumps: () => ({
    'coast-palace-gallery': { name: 'The palace: the public gallery', what: 'at the head of the long gallery in the afternoon: the sea and the ships in the windows on the right, the pictures on the left', hour: 9.2, zone: 'coast-gallery', say: 'The gallery is open to anyone.', at: [10.2, -29.6, 0], y: 10.6, setup() {} },
    'coast-palace-hall': { name: 'The palace: the great hall', what: 'just inside the great hall’s doors in the afternoon, the whole of it ahead of you', hour: 16.8, zone: 'coast-great-hall', say: 'Tables for two hundred, and nobody at them yet.', at: [0, 29.4, 3.14159], y: 10.6, setup() {} },
    'coast-palace-kitchens': { name: 'The palace: the kitchens', what: 'at the foot of the kitchens’ stair, by the fires. The hoist is ahead on the left: a hole in the floor, straight down to the boats', hour: 17, zone: 'coast-kitchens', say: 'The hoist goes straight down to the boats.', at: [18.8, 100.4, 0.6], y: -6.4, setup() {} },
    'coast-palace-guardroom': { name: 'The palace: the guardroom', what: 'inside the north gate’s guardroom. The stair on the left goes up to a door, and that to the palace’s roofs', hour: 10, zone: 'coast-guardroom', say: 'The stair goes up to the roofs.', at: [10.6, 0, -1.5708], y: 0, setup() {} },
  }),
};

/* Where people belong in these rooms, for piece 22: the rooms are empty until then. Each stands on a floor, clear of what is solid, and looks
   along `yaw`; `does` is what they are at, `day` the hours they keep. In the room's own metres */
export const PLACES = [
  { room: 'coast-gallery', id: 'guide', x: 11.4, z: -34.2, y: 10.6, yaw: 0, does: 'waits by the silver ship for somebody to show round', day: [8, 18] },
  { room: 'coast-gallery', id: 'looker', x: 9.0, z: -45.4, y: 10.6, yaw: Math.PI / 2, does: 'looks at a picture', day: [10, 16] },
  { room: 'coast-gallery', id: 'warder', x: 6.4, z: -29.2, y: 10.6, yaw: Math.PI, does: 'stands inside the door', day: [0, 24] },
  { room: 'coast-great-hall', id: 'steward', x: 2.4, z: 68.2, y: 10.6, yaw: 0, does: 'looks down the tables from the foot of the dais', day: [7, 22] },
  { room: 'coast-great-hall', id: 'layer', x: 5.2, z: 45.4, y: 10.6, yaw: Math.PI / 2, does: 'lays a table', day: [9, 17] },
  { room: 'coast-great-hall', id: 'guard-w', x: -2.9, z: 28.6, y: 10.6, yaw: Math.PI, does: 'stands at the great doors', day: [0, 24] },
  { room: 'coast-great-hall', id: 'guard-e', x: 2.9, z: 28.6, y: 10.6, yaw: Math.PI, does: 'stands at the great doors', day: [0, 24] },
  { room: 'coast-kitchens', id: 'cook', x: 9.0, z: 88.7, y: -6.4, yaw: 0.6, does: 'turns the spit', day: [5, 22] },
  { room: 'coast-kitchens', id: 'baker', x: -0.9, z: 91.9, y: -6.4, yaw: Math.PI / 2, does: 'minds the ovens', day: [3, 14] },
  { room: 'coast-kitchens', id: 'cutter', x: 6.2, z: 93.9, y: -6.4, yaw: 0, does: 'works at the long table', day: [6, 20] },
  { room: 'coast-kitchens', id: 'hoistman', x: 16.6, z: 98.6, y: -6.4, yaw: Math.PI / 2, does: 'works the hoist', day: [6, 19] },
  { room: 'coast-guardroom', id: 'sergeant', x: 14.4, z: 1.75, y: 0, yaw: 0, does: 'stands at the table', day: [0, 24] },
  { room: 'coast-guardroom', id: 'guard', x: 11.2, z: -2.6, y: 0, yaw: -Math.PI / 2, does: 'stands by the arms and the keys', day: [0, 24] },
];
