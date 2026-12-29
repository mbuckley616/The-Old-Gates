/* The Gilded Coast, piece 20 (Session 3734): the capital's shops, inns and houses inside, a zone each, built when first gone
   into. What a piece is and what its row may hold: the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md.

   The low quarter on the canals (piece 7) has four: its inn and three warehouses; the Avenue (piece 2) six; the old town (piece 6)
   four, each with a second way out. Each room is a file, `coast-rooms-<what>.js`,
   made with `Port` (coast-rooms-kit.js) to the measures of the house it is in (coast-rooms-houses.js), and exports PLACES: where
   its keeper stands and its guests may sit, for whoever is put there. They sell nothing yet, and nobody is in them */
import { G } from '../game/ctx.js';
import { S, earn } from '../game/state.js';
import { INN, INN_BEDS } from './coast-rooms-inn.js';
import { CASK } from './coast-rooms-cask.js';
import { FISH } from './coast-rooms-fish.js';
import { ROPE } from './coast-rooms-rope.js';
import { HOTEL, HOTEL_BEDS } from './coast-rooms-hotel.js';
import { DRAPER } from './coast-rooms-draper.js';
import { ARMOURER, armsHeard } from './coast-rooms-armourer.js';
import { armsSign } from './coast-rooms-armsign.js';
import { BAKER } from './coast-rooms-baker.js';
import { PHYSIC } from './coast-rooms-physic.js';
import { HERALD } from './coast-rooms-herald.js';
import { SHELLS, SHELLS_BEDS } from './coast-rooms-shells.js';
import { BIRDS } from './coast-rooms-birds.js';
import { CLOCKS } from './coast-rooms-clocks.js';
import { POOR } from './coast-rooms-poor.js';
import { check, checkArms, checkAvenue, checkOldtown } from './coast-rooms-houses.js';
import { DOORS } from './coast-avenue.js';
import { doors as basins } from './coast-basins.js';

const wrong = (s) => { console.error(s); (G.errs || (G.errs = [])).push(s); };
export const ROOMS_CITY = {
  id: 'rooms-city', order: 20, replaces: [],
  rooms: [INN, CASK, FISH, ROPE, HOTEL, DRAPER, BAKER, PHYSIC, HERALD, SHELLS, BIRDS, CLOCKS, POOR, ARMOURER],
  beds: [...INN_BEDS, ...HOTEL_BEDS, ...SHELLS_BEDS],
  build(g, zone) { check(basins(), wrong); checkAvenue(DOORS, wrong); checkOldtown(zone, wrong); checkArms(zone, wrong); return armsSign(g); },
  tick: armsHeard,
  jumps(kit) {
    /* `in_` metres further in than where one stands on coming through the door: with a wall at your back the view is inside your own head */
    const at = (r, in_ = 0) => { const [x, z, yaw] = r.stand; return [x - Math.sin(yaw) * in_, z - Math.cos(yaw) * in_, yaw]; }, setup = () => {}, rich = (level, gold = 6000) => { S.c.level = level; S.c.marks = 0; S.c.points = 0; earn(gold, true); };
    return {
      'coast-inn': { name: 'The Gilded Coast: the sailors’ inn', what: 'inside the inn on the low quays in the late afternoon, the sun coming in stripes through its half shut shutters. There are hammocks up the stair and a good bed over the door, a room to rent by the week at the top, and a way out onto the roof', hour: 15.6, zone: 'coast-inn', say: 'Go up as far as the stairs go.', at: at(INN, 1.8), y: 0, setup },
      'coast-inn-rent': { name: 'The Gilded Coast: a room to rent', what: 'at the locked door of the room to let at the top of the inn on the canals, with 200 gold in your purse. A week costs 60', hour: 10, zone: 'coast-inn', say: 'Rent the room, and put something in its chest.', at: [1.93, -2.75, Math.PI / 2], y: 5.677, setup() { earn(200, true); } },
      'coast-cask': { name: 'The Gilded Coast: the wine warehouse', what: 'inside a warehouse on a canal, one tall well up to its rafters. The ladders are drawn up. Climb its crates, bales and hanging loads, floor by floor, to whatever is under the roof', hour: 10.5, zone: 'coast-cask', say: 'The ladders are up. Climb the cargo.', at: at(CASK, 1.8), y: 0, setup },
      'coast-fish': { name: 'The Gilded Coast: the fish store', what: 'inside the fish store on a canal in the morning. Under its floor the canal comes in: go down by the trap, or drop through the hatch, and swim out under the quay', hour: 10.5, zone: 'coast-fish', say: 'Something is moored under the floor.', at: at(FISH, 3), y: 0, setup },
      'coast-rope': { name: 'The Gilded Coast: the rope store', what: 'inside the rope store on a canal, in the morning. Rope is twisted below, everything a ship needs is on the floor above, and the sails are sewn at the top, in stripes of sun', hour: 9, zone: 'coast-rope', say: 'The sails are at the top.', at: at(ROPE, 1.8), y: 0, setup },
      'coast-draper': { name: 'The Gilded Coast: the draper’s', what: 'inside the draper’s on the Avenue in the morning, under lengths of dyed cloth let down through two floors. At the top is the drying floor, hung so close with cloth that you cannot see across it. Push through to what is behind', hour: 10, zone: 'coast-draper', say: 'The drying floor is at the top.', at: at(DRAPER, 1.8), y: 0, setup },
      'coast-coeur-armourer': { name: 'The Gilded Coast: the armourer’s', what: 'inside the armourer’s on the Avenue in the morning, at level 18 with 6000 gold. Arms are sold down here and armour up the stair on the right. Through the arch on the left the smiths are at work', hour: 10, zone: 'coast-coeur-armourer', say: 'Arms at the counter, armour up the stair, the forge through the arch.', at: at(ARMOURER, 0.4), y: 0, setup() { rich(18); } },
      'coast-coeur-armourer-street': { name: 'The Gilded Coast: before the armourer’s', what: 'on the Avenue in the morning before the armourer’s, at level 5 with 1500 gold: its sign hangs over the arcade, and you can hear the forge. At this level it shows you steel and nothing better', hour: 10, zone: 'coast', say: 'The armourer’s is ahead on the left, under the sign.', at: [358.6, -399.0, 1.78], setup() { rich(5, 1500); } },
      'coast-baker': { name: 'The Gilded Coast: the baker’s', what: 'inside the baker’s on the Avenue in the morning, the oven alight. The flour is kept over the oven and its door is barred. Go up by the sacks and the oven’s back', hour: 9, zone: 'coast-baker', say: 'The flour loft is barred. Climb the oven.', at: at(BAKER, 1.8), y: 0, setup },
      'coast-physic': { name: 'The Gilded Coast: the apothecary’s', what: 'inside the apothecary’s on the Avenue in the morning: drawers and jars, then the stills, then the bones that hang over the study, then the herbs, and out onto the roof they are grown on', hour: 10, zone: 'coast-physic', say: 'Go up to the garden on the roof.', at: [-3.6, 1.2, -1.3], y: 0, setup },
      'coast-herald': { name: 'The Gilded Coast: the Herald’s house', what: 'inside the Herald’s house on the corner of the Court in the morning. On the floor of charts one of the two red hangings has a way behind it, and from the rolls under the roof a ladder goes up to the lookout', hour: 10, zone: 'coast-herald', say: 'One of the red hangings hides a way through.', at: [-2.4, 1.0, -1.3], y: 0, setup },
      'coast-hotel': { name: 'The Gilded Coast: the inn on the Avenue', what: 'inside the great inn on the Avenue in the morning: its hall, its gallery, its long balcony over the trees. There is a loft over the desk with no stair to it. Jump to it from the gallery, by the chandelier', hour: 9.5, zone: 'coast-hotel', say: 'The loft over the desk has lost its stair.', at: at(HOTEL), y: 0, setup },
      'coast-shells': { name: 'The Gilded Coast: the inn before the church', what: 'inside the small inn before the great church in the afternoon: a fire, a cat, and a shell hung up for everyone who ever slept there. Go up to the room under the roof; its back window opens onto the tiles, and planks go up from there to the church’s bridge', hour: 15, zone: 'coast-shells', say: 'The window upstairs lets you out onto the roofs.', at: at(SHELLS, 1.5), y: 0, setup },
      'coast-birds': { name: 'The Gilded Coast: the bird seller’s', what: 'inside the bird seller’s at the head of the quay steps in the morning. The shop is cages; the two floors over it are one, with a dead tree in it and the birds loose. Climb the tree to where they nest', hour: 10, zone: 'coast-birds', say: 'Go up, and climb the tree.', at: at(BIRDS, 0.9), y: 0, setup },
      'coast-clocks': { name: 'The Gilded Coast: the clock mender’s', what: 'inside the clock mender’s behind the great church in the late morning. No two clocks agree. The great one’s pendulum hangs down through all three floors, and its case is deep enough to step into', hour: 11, zone: 'coast-clocks', say: 'Look behind the great pendulum.', at: at(CLOCKS, 1), y: 0, setup },
      'coast-poor': { name: 'The Gilded Coast: the house in the blind alley', what: 'inside the poor house at the end of the old town’s blind alley in the late afternoon. Eight people sleep in the one room upstairs. The alley has a way out after all: through this kitchen, by the side door, down to the fig tree', hour: 16, zone: 'coast-poor', say: 'Look upstairs, then go out by the side door.', at: [-1.0, 1.2, 0.22], y: 0, setup },
    };
  },
};
