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
  id: 'rooms-palace', order: 18, replaces: [], rooms: [GALLERY, GREAT, KITCHENS, GUARDROOM],
  jumps: () => ({
    'coast-palace-gallery': { name: 'The palace: the public gallery', what: 'at the head of the long gallery in the afternoon: the sea and the ships in the windows on the right, the pictures on the left', hour: 15.2, zone: 'coast-gallery', say: 'The gallery is open to anyone.', at: [10.2, -29.6, 0], y: 10.6, setup() {} },
    'coast-palace-hall': { name: 'The palace: the great hall', what: 'just inside the great hall’s doors in the afternoon, the whole of it ahead of you', hour: 16.6, zone: 'coast-great-hall', say: 'Tables for two hundred, and nobody at them yet.', at: [0, 29.4, 3.14159], y: 10.6, setup() {} },
    'coast-palace-kitchens': { name: 'The palace: the kitchens', what: 'at the foot of the kitchens’ stair, by the fires. The hoist is ahead on the left: a hole in the floor, straight down to the boats', hour: 17, zone: 'coast-kitchens', say: 'The hoist goes straight down to the boats.', at: [18.8, 100.4, 0.6], y: -6.4, setup() {} },
    'coast-palace-guardroom': { name: 'The palace: the guardroom', what: 'inside the north gate’s guardroom. The stair on the left goes up to a door, and that to the palace’s roofs', hour: 10, zone: 'coast-guardroom', say: 'The stair goes up to the roofs.', at: [10.6, 0, -1.5708], y: 0, setup() {} },
  }),
};
