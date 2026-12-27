/* The Gilded Coast, piece 20 (Session 3734): the capital's shops, inns and houses inside, a zone each, built when first gone
   into. What a piece is and what its row may hold: the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md.

   The low quarter on the canals (piece 7) has four: its inn and three warehouses. Each room is a file, `coast-rooms-<what>.js`,
   made with `Port` (coast-rooms-kit.js) to the measures of the house it is in (coast-rooms-houses.js), and exports PLACES: where
   its keeper stands and its guests may sit, for whoever is put there. They sell nothing yet, and nobody is in them */
import { G } from '../game/ctx.js';
import { earn } from '../game/state.js';
import { INN, INN_BEDS } from './coast-rooms-inn.js';
import { CASK } from './coast-rooms-cask.js';
import { FISH } from './coast-rooms-fish.js';
import { ROPE } from './coast-rooms-rope.js';
import { HOTEL, HOTEL_BEDS } from './coast-rooms-hotel.js';
import { DRAPER } from './coast-rooms-draper.js';
import { BAKER } from './coast-rooms-baker.js';
import { PHYSIC } from './coast-rooms-physic.js';
import { HERALD } from './coast-rooms-herald.js';
import { check, checkAvenue } from './coast-rooms-houses.js';
import { DOORS } from './coast-avenue.js';
import { doors as basins } from './coast-basins.js';

const wrong = (s) => { console.error(s); (G.errs || (G.errs = [])).push(s); };
export const ROOMS_CITY = {
  id: 'rooms-city', order: 20, replaces: [],
  rooms: [INN, CASK, FISH, ROPE, HOTEL, DRAPER, BAKER, PHYSIC, HERALD],
  beds: [...INN_BEDS, ...HOTEL_BEDS],
  build() { check(basins(), wrong); checkAvenue(DOORS, wrong); return null; },
  jumps(kit) {
    const at = (r) => r.stand.slice(0, 3), setup = () => {};
    return {
      'coast-inn': { name: 'The Gilded Coast: the sailors’ inn', what: 'inside the inn on the low quays in the late afternoon, the sun coming in stripes through its half shut shutters. There are hammocks up the stair and a good bed over the door, a room to rent by the week at the top, and a way out onto the roof', hour: 15.6, zone: 'coast-inn', say: 'Go up as far as the stairs go.', at: at(INN), y: 0, setup },
      'coast-inn-rent': { name: 'The Gilded Coast: a room to rent', what: 'at the locked door of the room to let at the top of the inn on the canals, with 200 gold in your purse. A week costs 60', hour: 10, zone: 'coast-inn', say: 'Rent the room, and put something in its chest.', at: [1.93, -2.75, Math.PI / 2], y: 5.677, setup() { earn(200, true); } },
      'coast-cask': { name: 'The Gilded Coast: the wine warehouse', what: 'inside a warehouse on a canal, one tall well up to its rafters. The ladders are drawn up. Climb its crates, bales and hanging loads, floor by floor, to whatever is under the roof', hour: 10.5, zone: 'coast-cask', say: 'The ladders are up. Climb the cargo.', at: at(CASK), y: 0, setup },
      'coast-fish': { name: 'The Gilded Coast: the fish store', what: 'inside the fish store on a canal in the morning. Under its floor the canal comes in: go down by the trap, or drop through the hatch, and swim out under the quay', hour: 10.5, zone: 'coast-fish', say: 'Something is moored under the floor.', at: at(FISH), y: 0, setup },
      'coast-rope': { name: 'The Gilded Coast: the rope store', what: 'inside the rope store on a canal, in the morning. Rope is twisted below, everything a ship needs is on the floor above, and the sails are sewn at the top, in stripes of sun', hour: 9, zone: 'coast-rope', say: 'The sails are at the top.', at: at(ROPE), y: 0, setup },
      'coast-draper': { name: 'The Gilded Coast: the draper’s', what: 'inside the draper’s on the Avenue in the morning, under lengths of dyed cloth let down through two floors. At the top is the drying floor, hung so close with cloth that you cannot see across it. Push through to what is behind', hour: 10, zone: 'coast-draper', say: 'The drying floor is at the top.', at: at(DRAPER), y: 0, setup },
      'coast-baker': { name: 'The Gilded Coast: the baker’s', what: 'inside the baker’s on the Avenue in the morning, the oven alight. The flour is kept over the oven and its door is barred. Go up by the sacks and the oven’s back', hour: 9, zone: 'coast-baker', say: 'The flour loft is barred. Climb the oven.', at: at(BAKER), y: 0, setup },
      'coast-physic': { name: 'The Gilded Coast: the apothecary’s', what: 'inside the apothecary’s on the Avenue in the morning: drawers and jars, then the stills, then the bones that hang over the study, then the herbs, and out onto the roof they are grown on', hour: 10, zone: 'coast-physic', say: 'Go up to the garden on the roof.', at: at(PHYSIC), y: 0, setup },
      'coast-herald': { name: 'The Gilded Coast: the Herald’s house', what: 'inside the Herald’s house on the corner of the Court in the morning. On the floor of charts one of the two red hangings has a way behind it, and from the rolls under the roof a ladder goes up to the lookout', hour: 10, zone: 'coast-herald', say: 'One of the red hangings hides a way through.', at: at(HERALD), y: 0, setup },
      'coast-hotel': { name: 'The Gilded Coast: the inn on the Avenue', what: 'inside the great inn on the Avenue in the morning: its hall, its gallery, its long balcony over the trees. There is a loft over the desk with no stair to it. Jump to it from the gallery, by the chandelier', hour: 9.5, zone: 'coast-hotel', say: 'The loft over the desk has lost its stair.', at: at(HOTEL), y: 0, setup },
    };
  },
};
