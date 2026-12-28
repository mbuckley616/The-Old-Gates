/* global THREE */
/* Ironhaven, rooms behind the city’s doors (Session 3569; docs/regions/ironhaven.md, "What must be done to hold that", 5).

   THE RULE. A room is one row, and a file of its own: `world/ironhaven-rooms-<what>.js` exports it, and it is listed here on
   two lines of its own, an import and a place in `ROWS`, each in the order of the alphabet (so several sessions can add
   one at a time without meeting). Nothing else has to be touched: not `game/play.js`, `world/regions.js` or the map.

     export const INN = {
       id: 'iron-inn',                 the room's zone: `G.zone` while you are in it. A save keeps it: NEVER renamed
       name: 'The Inn in Low Town',    on screen as you come in, on the map’s page and at its door
       within: 'Within the inn …',     how the map’s page says where you are (else "Within " and the name)
       door: { x, z, y, yaw },         where you stand OUTSIDE, in the city’s own metres, your back to the door: `yaw` faces the
                                       street, `y` is the step’s height. You go in from here and come out to here
       spot: { x, z, r },              where `E` answers outside, if not at `door` itself
       stand: [x, z, yaw, y],          where you stand INSIDE as you come in, your back to the door (`y` 0 if it is left out)
       leave: { x, z, r },             where `E` answers inside, if not at `stand` itself
       build(g, zone) { … },           draws it into the group `g`, makes it solid in `zone`, and returns what a region’s
                                       build returns, each optional: `chests`, `spots`, `fires`, `glows` (a light
                                       with no flame drawn), `lamps`, `smokes`
       roof: (x, z) => y,              the ceiling a jump and the camera stop at (none: left open)
       light: { day: {…}, night: {…} },   what differs from `MOOD` below, by day and by lamplight; eased between them by the
                                       hour and the cloud
       sun: true,                      it has windows a low sun comes in at. Then the mesh named `shell` in `build`’s return
                                       (walls with their windows left open, and the roof) throws the shadow by day, and by lamplight
                                       does not, the light then coming from overhead
       air: 0.5,                       how much of the street’s air, rain, birds and night is heard through its walls, 0 to 1
       step: 'step_wood',              what is underfoot, a sound’s name or (x, z, y) => one ('step_stone' if left out)
       plan: [[x0, z0, x1, z1], …],    its floors for the small map, in the room’s own metres
       tick(p, dt, room) { … },        each frame while you are in it, if it needs one
       wake: [x, z, yaw, y],           where one who dies in it begins again (none: where they last rested)
       zone: (Z) => { … },             what its zone is beyond a floor at 0: its ground, its water (Session 3619)
       foes: () => [ … ],               its enemies, as rows of a region’s `foes`, each with `zone` the room’s id
       doors: () => [in, out],         its two spots, if its door is not on the street but in another room, or may be locked
                                       (the room to rent, ironhaven-rooms-loft.js; Session 3599). `door` is then still the
                                       street door of the house it is in: the map and the roads measure from there
     };

   ONE ZONE A ROOM, not one that holds them all. Each has then its own origin (so its builder works in the building’s own
   metres), its own light, roof and sound with no question of which part one is in, its own file and nobody’s ground to
   keep off; two can never be seen, heard or lit at once; and a save names the room and not a coordinate in a warehouse
   of them. What it costs is a zone’s empty grid each, which is nothing. Lay a room out as its outside is: x east, z south,
   the floor at y 0, turned as the building is turned, so the sun comes in at the window it should.

   BUILT WHEN IT IS FIRST GONE INTO, behind the door’s dark, and kept (`raise`): the city’s own load is the same with
   twenty rooms as with none. While you are inside, the whole city is not drawn (`showZone`, game/play.js, hides what is
   built in a region while you are in a room of it), its land is kept, and out is as quick as in.
   A save made inside loads inside, on the same spot. One who dies inside wakes at the last place they rested (a room has no
   `wake` of its own). Weather and wind stop at the door and are heard through the wall. A bed in one is a row of `BEDS`
   (world/beds.js) with `zone` set to the room’s id and `door: true`, so that roads to it are measured from its door. Whoever
   is stood in one is given the room’s id as their zone, as in any other.
   What rooms are furnished with (windows from inside, tables, casks, lanterns, a hearth’s fire) is `ironhaven-rooms-kit.js`.
   A piece edits neither `ironhaven.js`, `ironhaven-parts.js`, `game/jumps.js` nor another piece */
import { G } from '../game/ctx.js';
import { BARRACKS } from './ironhaven-rooms-barracks.js';
import { CHAPELROOM } from './ironhaven-rooms-chapel.js';
import { EMBERS } from './ironhaven-rooms-embers.js';
import { FINEHOUSE } from './ironhaven-rooms-finehouse.js';
import { FURNACE_ROOM } from './ironhaven-rooms-furnace.js';
import { HALL } from './ironhaven-rooms-hall.js';
import { HERALD_ROOM } from './ironhaven-rooms-herald.js';
import { INN } from './ironhaven-rooms-inn.js';
import { LAKEGATE } from './ironhaven-rooms-lakegate.js';
import { LIBRARY } from './ironhaven-rooms-library.js';
import { LOFT } from './ironhaven-rooms-loft.js';
import { OLDHOUSE } from './ironhaven-rooms-oldhouse.js';
import { PEGS } from './ironhaven-rooms-pegs.js';
import { SMITHY } from './ironhaven-rooms-smithy.js';
import { SUPPLIES } from './ironhaven-rooms-supplies.js';
import { SWORN } from './ironhaven-rooms-sworn.js';
import { VAULTROOM } from './ironhaven-rooms-vault.js';
import { WATERSEAL_ROOM } from './ironhaven-rooms-waterseal.js';
import { WENROOM } from './ironhaven-rooms-wen.js';
import { openRooms, doors } from './roomkit.js';
export { DAY, MOOD } from './roomkit.js';

export const ROWS = [
  BARRACKS,
  CHAPELROOM,
  EMBERS,
  FINEHOUSE,
  FURNACE_ROOM,
  HALL,
  HERALD_ROOM,
  INN,
  LAKEGATE,
  LIBRARY,
  LOFT,
  OLDHOUSE,
  PEGS,
  SMITHY,
  SUPPLIES,
  SWORN,
  VAULTROOM,
  WATERSEAL_ROOM,
  WENROOM,
];

/* the light a room has, its door's two spots and the rest of what makes one are `roomkit.js`'s since Session 3697, for the
   Gilded Coast's rooms to be made by too */
openRooms(ROWS, 'ironhaven', 'Ironhaven');
export const ROOMS = {
  id: 'rooms', order: 16,
  get foes() { return ROWS.flatMap((r) => (r.foes ? r.foes() : [])); },   /* who fights you in one of them, each row with its own `zone` (the Crypt of Embers; Session 3618) */
  *build(g, zone) {
    for (const r of ROWS) if (r.outside) { yield; const w = r.outside(g, zone); if (w && w.next) yield* w; } yield;   /* a door the street does not have yet, drawn by its room (the Armory’s) */
    G.emit('built', 'ironhaven', { spots: ROWS.flatMap(doors) });
    G.roomfolkReady = G.roomfolkReady || import('./ironhaven-roomfolk.js').catch((e) => { console.error('ironhaven room folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); });   /* the people in them, made as each is entered (Session 3579) */
    return null;
  },
  jumps: (kit) => Object.assign({}, ...ROWS.map((r) => (r.jumps ? r.jumps(kit) : {})), {
    /* two rooms at the hour their people make them (`ironhaven-roomfolk.js`; Session 3579) */
    'ironhaven-inn-evening': { name: 'Ironhaven: the inn, full', what: 'inside the inn in Low Town in the evening, with the day’s work over: fourteen people at the tables, in the booths, behind the bar, by the fire and up on the gallery. Every room in the city now has people in it at the hours it is used. They nod, let you by, and start if you draw a sword', hour: 19.4, zone: 'iron-inn', say: 'Walk among the tables.', at: [3.4, 0.95, -Math.PI / 2], y: 0, setup() {} },
    'ironhaven-barracks-mess': { name: 'Ironhaven: the barracks at dinner', what: 'inside the barracks at midday, with twelve soldiers off duty at the long tables and a cook at the pot. Later they train at the straw men, play dice and sleep in the bunks', hour: 12.55, zone: 'iron-barracks', say: 'Dinner in the barracks.', at: [0, -2, 0], y: 0, setup() {} },
  }),
};
