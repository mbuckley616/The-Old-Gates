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
import { check } from './coast-rooms-houses.js';
import { doors as basins } from './coast-basins.js';

const wrong = (s) => { console.error(s); (G.errs || (G.errs = [])).push(s); };
export const ROOMS_CITY = {
  id: 'rooms-city', order: 20, replaces: [],
  rooms: [INN, CASK, FISH, ROPE],
  beds: INN_BEDS,
  build() { check(basins(), wrong); return null; },
  jumps(kit) {
    const at = (r) => r.stand.slice(0, 3), setup = () => {};
    return {
      'coast-inn': { name: 'The Gilded Coast: the sailors’ inn', what: 'inside the inn on the low quays in the late afternoon, the sun coming in stripes through its half shut shutters. There are hammocks up the stair and a good bed over the door, a room to rent by the week at the top, and a way out onto the roof', hour: 15.6, zone: 'coast-inn', say: 'Go up as far as the stairs go.', at: at(INN), y: 0, setup },
      'coast-inn-rent': { name: 'The Gilded Coast: a room to rent', what: 'at the locked door of the room to let at the top of the inn on the canals, with 200 gold in your purse. A week costs 60', hour: 10, zone: 'coast-inn', say: 'Rent the room, and put something in its chest.', at: [1.93, -2.75, Math.PI / 2], y: 5.677, setup() { earn(200, true); } },
      'coast-cask': { name: 'The Gilded Coast: the wine warehouse', what: 'inside a warehouse on a canal, one tall well up to its rafters. The ladders are drawn up. Climb its crates, bales and hanging loads, floor by floor, to whatever is under the roof', hour: 10.5, zone: 'coast-cask', say: 'The ladders are up. Climb the cargo.', at: at(CASK), y: 0, setup },
      'coast-fish': { name: 'The Gilded Coast: the fish store', what: 'inside the fish store on a canal in the morning. Under its floor the canal comes in: go down by the trap, or drop through the hatch, and swim out under the quay', hour: 10.5, zone: 'coast-fish', say: 'Something is moored under the floor.', at: at(FISH), y: 0, setup },
      'coast-rope': { name: 'The Gilded Coast: the rope store', what: 'inside the rope store on a canal, in the morning. Rope is twisted below, everything a ship needs is on the floor above, and the sails are sewn at the top, in stripes of sun', hour: 9, zone: 'coast-rope', say: 'The sails are at the top.', at: at(ROPE), y: 0, setup },
    };
  },
};
