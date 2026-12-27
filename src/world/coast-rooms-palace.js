/* The Gilded Coast, piece 18: the palace's rooms (Session 3729). What a piece is and what its row may hold: the head of
   world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. The palace itself is coast-palace*.js.
     the public gallery  coast-rooms-palace-gallery.js   the court's north-east door
     the great hall      coast-rooms-palace-hall.js      the court's south-east door
     the kitchens        coast-rooms-palace-kitchen.js   the south pavilion's crossing
     the guardroom       coast-rooms-palace-guard.js     the north gate's yard; and out again on the roof
   What they are built with is -build.js, and their light and the sea outside their windows -light.js */
import { GALLERY } from './coast-rooms-palace-gallery.js';
import { GREAT } from './coast-rooms-palace-hall.js';

export const ROOMS_PALACE = {
  id: 'rooms-palace', order: 18, replaces: [], rooms: [GALLERY, GREAT],
  jumps: () => ({
    'coast-palace-gallery': { name: 'The palace: the public gallery', what: 'at the head of the long gallery in the afternoon: the sea and the ships in the windows on the right, the pictures on the left', hour: 15.2, zone: 'coast-gallery', say: 'The gallery is open to anyone.', at: [10.2, -29.6, 0], y: 10.6, setup() {} },
    'coast-palace-hall': { name: 'The palace: the great hall', what: 'just inside the great hall’s doors in the afternoon, the whole of it ahead of you', hour: 15.4, zone: 'coast-great-hall', say: 'Tables for two hundred, and nobody at them yet.', at: [0, 29.4, 3.14159], y: 10.6, setup() {} },
  }),
};
