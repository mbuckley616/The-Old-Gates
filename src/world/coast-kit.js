/* The Gilded Coast, piece 1: the house kit (docs/regions/gilded-coast-pieces.md; Session 3703, on the ground laid by
   piece 0). Every house of this region comes from here: pale stone and plaster, red tile, faded shutters, balconies,
   arcades, stairs outside, terraces. THE FILE IS FROZEN: a quarter calls it and never changes it. If a field is wanting, ask
   whoever runs the round. What follows is the contract; it is all a piece needs to read.

   ---- what a quarter's piece does ----
     import { drain } from '../core/util.js';
import { lay } from './coast-kit.js';
     build(g, zone) { const D = lay(g, zone, { id: 'old', look: 'old', ok: (x, z) => ..., keep: [...], streets: [...] }); }
   That is all. It is drawn near where the player is and far everywhere else, by itself, and solid as it is drawn: roofs,
   balconies, stairs, arcades and terraces hold a body up. Its cost: one draw for all its far shapes, and one for each
   56 m block of it that is near (a dozen at most, seen and unseen)

   ---- one worked street ----
     lay(g, zone, { id: 'quay', look: 'basins', bounds: [500, 660, 60, 140], open: (x, z) => x > 640,
       keep: [[560, 580, 60, 90]],                                  // a square, left empty for a church
       streets: [{ pts: [[524, 99], [600, 99], [650, 110]], wide: 7, storeys: [3, 4], shops: 0.4 },
                 { pts: [[524, 80], [650, 80]], wide: 10, sides: 'left', arcade: true, look: 'port' }] });

   ---- lay(g, zone, def) -> a District ----
     id       its name: names its meshes and seeds every roll, so the same quarter is laid every time. A house's own id
              is `coast-<id>:<street>:<stretch><l or r>:<place in the row>`
     look     its register, below. A street may have its own
     streets  the rows, below
     bounds   [x0, x1, z0, z1], or `poly`: [[x, z], ...] in order, or `ok`: (x, z) => true where a house's corner may
              stand. All that are given hold. A plot that would cross them, a kept place, another street, a house already
              laid (of THIS call: lay a quarter in one) or ground that falls over 4.5 m under it is tried shallower, then
              narrower, then not laid, and the row carries on past it. Streets are laid in the order given: the great
              one first
     keep     places left empty: [x0, x1, z0, z1], { x, z, r } or { poly }
     open     (x, z) => true for a square, a quay or a garden that is not one of `streets`: a side or a back that looks onto
              it (2.5 m out from the wall) is finished as a front. A street does this by itself: so a corner house turns
              its corner
     ground   (x, z) => height; by default the land's
     block    56: the grain of the switch between near and far, in metres

   ---- the registers (`look`), and what a street of each is unless it says otherwise ----
     'avenue' great stone fronts: a tall ground floor in deep courses, a noble floor with balconies, one or two plain ones,
              an attic over a great cornice. storeys [4, 5], width [8.5, 13], depth [11, 14], shops 0.7, wide 20,
              arcade 'wide'
     'hill'   villas in walled gardens with a gate before the door: hipped roofs, terraces, lantern rooms on top.
              storeys [2, 3], width [12, 17] (with `yard`, the PLOT's), depth [9, 12], yard [2.6, 4.2], wide 8
     'old'    narrow, stacked, worn, each floor a little out over the one below; stairs outside, washing over the
              street, vines. storeys [2, 4], width [5, 7.5], depth [7, 9.5], stairs 0.3, wash 0.4, shops 0.22, wide 4.5
     'basins' warehouses with a door over a door and a beam to haul by (`stores` 0.6 of them), sailors' painted houses
              between. storeys [3, 4], width [7, 10], depth [9, 12], wide 9
     'port'   the sailors' houses, with a warehouse here and there (`stores` 0.18). storeys [2, 3], width [5.5, 8],
              depth [7, 10], stairs 0.25, wash 0.25, wide 6
     'farm'   country houses. storeys [1, 2], width [9, 13], depth [7, 9], gap 0.8, wide 6

   ---- a street ----
     pts      [[x, z], ...]: its middle line. Houses stand along both sides of each stretch and face it
     wide     from wall to wall. Where a house stands back, it is behind this line
     sides    'both', 'left' or 'right' of the way its points run
     storeys, width, depth     [least, most]
     set      [0, 0.45]: how far a front stands back from the line (not with an arcade)
     gap      0 to 1: how often an alley is left between two houses
     roofs    { side, front, hip, flat }: weights. `side` slopes to the street, `front` has its gable there, `hip` slopes on
              every open side, `flat` is a terrace with a parapet, some with a pergola. (`mansard` is read as `flat`)
     shops    0 to 1: the share with a shop's window, awning, crates and a sign (a picture, never a word). None where the
              street climbs more than a metre along the front
     arcade   true, or the share of houses; 'wide' is true on a street 20 m wide or more. The ground floor stands back
              2.7 m behind piers and arches, inside the plot: one walks under the houses, dry, from one end of the row to
              the other (the rain's own row is the piece's: `shelter`). The floor is one step up and level with each house
     stairs   0 to 1: the share, of houses 5.4 m wide or more, with a flight up the front to the first floor's own door
              (it stands 1.1 m out into the street)
     yard     [least, most]: a garden of that depth before each house, a metre or two at its sides, and a wall 1.9 m high
              round it with a gate. 0 for none
     stores   'basins' and 'port': the share that are warehouses
     wash     0 to 1: how often a line of washing is hung across, where the street is 8 m wide or less
     look     the street's own register

   ---- the District it returns ----
     houses   a sheet for each: id, x, z, yaw (its front faces (sin yaw, cos yaw)), w, d, n (storeys), F (its floor's
              height), E (its eaves over that), top, roof, look, shop
     lit      its lamps, as `lit` rows (coast-parts.js): [x, y, z, r, g, b, reach]. Piece 26 decides which burn
     roofAt(x, z)   the height of the roof under a place, or -Infinity
     show('near' | 'far' | 'auto')   the whole of it at one finish, for a picture or a count
     tris     { near (what is made at present), far }
     add, remove, dispose, solid, update   `lay` has called what is needed

   ---- a house by itself ----
     house(spec, place) -> its sheet. spec { look ('avenue', 'hill', 'old', 'store', 'sailor' or 'farm'), w, d, storeys,
       roof, shop, stair, arcade, chimney (how many), altana (a lantern room), dress: { L, R, B } (which of its other
       sides are fronts), party: { left, right } (true: a wall that is not seen), yard: { front, left, right }, seed }
       place { x, z, yaw, floor, low (the lowest ground under it), ground }. Left and right are as you FACE it from the
       street, back to front: left is -x of its own frame, whose x runs along the front and whose z comes out of the door
     raise(g, zone, sheets, id) -> a District of sheets placed by hand

   ---- what to know ----
     A house's paving, street furniture, lamps' light and people are the quarter's. The floor of a house is set by the
     highest ground at its front, with a stone foot down to the lowest and steps at its door (seven at most): grade a street
     so that it does not fall more than a metre and a half along one front, or its houses stand on tall feet. The steps at a door
     are solid from the side as well as underfoot, each a little under its tread; the lowest, to about 0.35 m, are only a floor,
     so that one steps up onto a flight from beside it (Session 3748). Lit windows,
     and the shutters that close at dusk, are drawn by the hour and cost nothing. Nothing outside this region may import this
     file (world/far.js) */
import { drain } from '../core/util.js';
import { quarterSteps, standing, watchQuarters } from './coast-kit-quarter.js';
import { plan } from './coast-kit-house.js';

/* (piece 0's stand-ins say no `look`: theirs is read off their names) */
const GREY = { avenue: 'avenue', hill: 'hill', old: 'old', basins: 'basins', port: 'port', hamlets: 'farm' };

export const lay = (g, zone, def) => drain(laySteps(g, zone, def));
export function* laySteps(g, zone, def) { const D = yield* quarterSteps({ ...def, look: def.look || GREY[def.id.replace(/^grey-/, '')] || 'avenue', id: 'coast-' + def.id }); yield; D.add(g, zone); watchQuarters(g, [D]); return D; }
export const house = (spec, place) => plan(spec, place);
export function raise(g, zone, sheets, id) { const D = standing(sheets, 'coast-' + id); D.add(g, zone); watchQuarters(g, [D]); return D; }

export const KIT = {
  id: 'kit', order: 1,
  jumps(kit) {
    const setup = () => { kit.leaper(200); kit.S.c.glide = true; }, at = (...a) => kit.facing(...a);
    return {
      'coast-kit': { name: 'The Gilded Coast: the great street', what: 'on the capital’s main street in the morning, between two rows of great pale houses. Walk in under the arches along either side, or leap up to a balcony, a terrace or the roofs', hour: 9.5, zone: 'coast', say: 'Walk under the arches, then leap onto a roof.', at: at(190, -410, 330, -411), setup },
      'coast-kit-old': { name: 'The Gilded Coast: the old town', what: 'in a narrow street of the old town in the afternoon: worn plaster, stairs up the outsides of the houses, washing overhead. Climb a stair, or leap to the roofs', hour: 14.5, zone: 'coast', say: 'Go up a stair, or leap to the roofs.', at: at(385, 175, 430, 150), setup },
      'coast-kit-hill': { name: 'The Gilded Coast: the mages’ hill', what: 'on the hill of rich houses behind the main street, in the morning: villas in walled gardens, with little open rooms on their roofs to watch the sea from', hour: 10, zone: 'coast', say: 'The villas. Leap to a roof with an open room on it.', at: at(262, -487, 300, -490), setup },
      'coast-kit-basins': { name: 'The Gilded Coast: the harbour streets', what: 'in a street of warehouses and sailors’ houses by the canals, in the morning: doors one over another, with a beam at the top to haul goods by', hour: 9, zone: 'coast', say: 'Warehouses and sailors’ houses.', at: at(546, 99, 600, 99), setup },
    };
  },
};
